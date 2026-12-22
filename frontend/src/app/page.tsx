import Link from 'next/link';

// Fixed data for the three cards
const steps = [
  {
    no: '01',
    title: 'Raise',
    text: 'Submit your issue with a clear title, description and urgency level. You get a tracked ticket number.',
  },
  {
    no: '02',
    title: 'We assign',
    text: 'A senior sends your ticket to a specialist with a deadline. Overdue tickets move to high priority automatically.',
  },
  {
    no: '03',
    title: 'Solved',
    text: 'Reply to our support team in one thread and see the history of every status change.',
  },
];

// Button styles, written once and reused
const button = 'rounded border border-ledger px-5 py-2.5 font-semibold';
const primary = `${button} bg-ledger text-white`;
const secondary = `${button} bg-white text-ledger`;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <header className="flex items-center justify-between border-b border-rule px-6 py-4">
        <div>
          <strong>Complaint Desk</strong>
          <span className="block text-sm text-ledger">Crestline Securities</span>
        </div>
        <Link href="/login" className={primary}>
          Login
        </Link>
      </header>

      <main className="flex-1">
        <section className="px-6 py-20">
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">
            Raise it. Track it. Solve it.
          </h1>
          <p className="mb-6 max-w-xl leading-relaxed">
            A resolution desk for Crestline Securities clients. Report deposit
            delays, trade mismatches or account issues and follow every update
            until closure.
          </p>
          <div className="flex gap-3">
            <Link href="/login" className={primary}>
              Login
            </Link>
            <Link href="/register" className={secondary}>
              Register
            </Link>
          </div>
        </section>

        <section className="bg-shade px-6 py-12">
          <h2 className="mb-6 text-2xl font-bold">
            How every complaint is handled
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article
                key={step.no}
                className="rounded border border-rule bg-white p-5"
              >
                <span className="text-2xl font-bold text-ledger">{step.no}</span>
                <h3 className="my-2 font-bold">{step.title}</h3>
                <p className="leading-relaxed">{step.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="flex flex-wrap justify-between gap-2 border-t border-rule px-6 py-4 text-sm">
        <span>Crestline Securities · Client Support &amp; Grievance Resolution</span>
        <span>Support desk</span>
      </footer>
    </div>
  );
}