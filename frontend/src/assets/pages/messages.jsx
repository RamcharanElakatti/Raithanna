export default function Messages() {
  return (
    <main className="min-h-[calc(100vh-76px)] bg-[#f5f8f5] px-5 py-10 max-[760px]:min-h-[calc(100vh-110px)] max-[760px]:px-4 max-[760px]:py-7">
      <div className="mx-auto max-w-[1000px]">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39895b]">
          Raithanna Portal
        </p>
        <div className="mt-2">
          <h1 className="text-3xl font-bold tracking-tight text-[#183b27]">
            Messages
          </h1>
          <p className="mt-2 text-sm text-[#64748b]">
            Keep your farming conversations in one place.
          </p>
        </div>

        <section className="mt-6 grid min-h-[420px] overflow-hidden rounded-2xl border border-[#e5ece6] bg-white shadow-[0_8px_28px_rgba(27,45,65,0.06)] md:grid-cols-[300px_1fr]">
          <aside className="border-b border-[#edf1ed] md:border-b-0 md:border-r">
            <div className="border-b border-[#edf1ed] px-5 py-4">
              <h2 className="font-semibold text-[#27364b]">Inbox</h2>
            </div>
            <div className="px-5 py-8 text-center text-sm text-[#64748b]">
              No conversations yet
            </div>
          </aside>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eff8ef] text-[#39895b]">
              <svg aria-hidden="true" className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" />
                <path d="M8 11h8m-8 3h5" />
              </svg>
            </span>
            <h2 className="mt-5 text-lg font-semibold text-[#183b27]">
              Your messages will appear here
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#64748b]">
              When you start a conversation with another member, you&apos;ll find it in your inbox.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
