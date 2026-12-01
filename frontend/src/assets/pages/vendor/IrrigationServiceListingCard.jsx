import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react'
import { IRRIGATION_SERVICE_IMAGE_URL } from '../../../services/irrigationServices.js'

function getIrrigationServiceImage(item) {
  return item.imageUrl || IRRIGATION_SERVICE_IMAGE_URL
}

export function IrrigationServiceListingCard({ item, footer }) {
  return (
    <div className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#e0ece2] bg-white shadow-xs transition-all hover:shadow-md">
      <div>
        <div className="relative h-44 w-full overflow-hidden bg-slate-100">
          <img
            src={getIrrigationServiceImage(item)}
            alt={item.serviceName}
            className="w-full h-full object-cover"
            onError={(event) => {
              event.currentTarget.onerror = null
              event.currentTarget.src = IRRIGATION_SERVICE_IMAGE_URL
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
          <div className="absolute inset-x-2.5 top-2.5 flex flex-wrap items-start justify-between gap-1">
            <span className="max-w-full whitespace-normal break-words rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-emerald-900 shadow-xs">
              {item.serviceType || 'Irrigation'}
            </span>
            {item.warrantyPeriod && (
              <span className="flex max-w-full items-center whitespace-normal break-words rounded-full bg-white/95 px-2 py-0.5 text-xs font-semibold text-emerald-800 shadow-xs">
                <ShieldCheck className="mr-1 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                {item.warrantyPeriod}
              </span>
            )}
          </div>
          <div className="absolute bottom-2 left-3 text-white">
            <p className="text-xs font-medium text-emerald-100">Micro-Irrigation & Water Treatment</p>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <h4 className="text-base font-bold text-gray-900 leading-snug">
            {item.serviceName}
          </h4>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
            <div>
              <span className="text-xs text-gray-500 block">Pricing Basis</span>
              <span className="text-base font-extrabold text-emerald-900">
                {item.basePrice ? `₹${Number(item.basePrice).toLocaleString('en-IN')}` : item.priceOrQuotation}
              </span>
            </div>
            {item.installationCharges > 0 && (
              <span className="whitespace-normal break-words rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs font-semibold text-emerald-700">
                Install: ₹{item.installationCharges}
              </span>
            )}
          </div>
          {item.equipmentOffered && (
            <div className="text-xs text-gray-600">
              <strong>Equipment / Parts:</strong> {item.equipmentOffered}
            </div>
          )}
          <div className="space-y-1 text-xs text-gray-500 pt-1">
            <div className="flex items-center">
              <MapPin className="w-3.5 h-3.5 mr-1 text-emerald-600 shrink-0" />
              <span>Coverage: {item.serviceCoverage || 'Full Mandal'}</span>
            </div>
            <div className="flex items-center">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600 shrink-0" />
              <span>Ready for dispatch & installation</span>
            </div>
          </div>
          {item.description && (
            <p className="whitespace-pre-wrap break-words rounded-lg border border-gray-100 bg-gray-50 p-2.5 text-xs text-gray-600">
              {item.description}
            </p>
          )}
        </div>
      </div>
      {footer}
    </div>
  )
}
