import { ClipboardList, FileText, MapPin, Stethoscope } from 'lucide-react'

export default function DiseaseCase({
  cases,
  reportedRequestIds,
  reports,
  onViewReport,
  onDiagnose,
}) {
  if (!cases.length) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <ClipboardList className="mx-auto h-10 w-10 text-gray-300" />
        <h2 className="mt-3 font-bold text-gray-800">No disease cases found</h2>
        <p className="mt-1 text-sm text-gray-500">
          Farmer-submitted crop health requests will appear here.
        </p>
      </div>
    )
  }

  return (
    <section aria-label="Disease cases" className="space-y-3">
      {cases.map((request) => {
        const isReported = reportedRequestIds.has(request.id)
        const report = reports.find((item) => item.requestId === request.id)

        return (
          <article
            className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-start sm:justify-between sm:p-5"
            key={request.id}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-gray-900">{request.farmerName}</h2>
                {request.isDemo && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Sample
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    isReported
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isReported ? 'Report sent' : 'Awaiting review'}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                {request.location || 'Location not provided'}
              </p>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <p><strong>Crop:</strong> {request.crop || request.cropName}</p>
                <p><strong>Date noticed:</strong> {request.dateNoticed || 'Not provided'}</p>
                {request.affectedArea && (
                  <p><strong>Affected area:</strong> {request.affectedArea}</p>
                )}
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-gray-700">
                <strong>Symptoms:</strong> {request.symptoms || 'No symptom description provided.'}
              </p>
              {(request.photoDataUrl || request.photoUrl) && (
                <img
                  alt={`Crop submitted by ${request.farmerName}`}
                  className="mt-3 max-h-56 rounded-xl border border-gray-200 object-contain"
                  src={request.photoDataUrl || request.photoUrl}
                />
              )}
            </div>
            {isReported ? (
              <button
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-emerald-700 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
                onClick={() => onViewReport(report)}
                type="button"
              >
                <FileText className="h-4 w-4" />
                View Report
              </button>
            ) : (
              <button
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                onClick={() => onDiagnose(request)}
                type="button"
              >
                <Stethoscope className="h-4 w-4" />
                Diagnose & Report
              </button>
            )}
          </article>
        )
      })}
    </section>
  )
}

export function SentReports({ reports, onViewReport }) {
  if (!reports.length) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-gray-300" />
        <h2 className="mt-3 font-bold text-gray-800">No reports sent yet</h2>
        <p className="mt-1 text-sm text-gray-500">
          Reports you send to farmers will appear here.
        </p>
      </div>
    )
  }

  return (
    <section aria-label="Sent reports" className="space-y-3">
      {reports.map((report) => (
        <article
          className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
          key={report.id}
        >
          <div>
            <p className="font-bold text-gray-900">{report.crop} — {report.diagnosis}</p>
            <p className="mt-1 text-xs text-gray-600">
              {report.farmerName} · {report.location || 'Location not provided'} · Severity: {report.severity}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Sent {new Date(report.sentAt).toLocaleString()}
            </p>
          </div>
          <button
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-700 px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
            onClick={() => onViewReport(report)}
            type="button"
          >
            <FileText className="h-4 w-4" />
            View Report
          </button>
        </article>
      ))}
    </section>
  )
}
