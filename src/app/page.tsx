import Header from '@/components/Header';
import Footer from '@/components/Footer';
import IncomeCalculator from '@/components/IncomeCalculator';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="pt-16 pb-8 sm:pt-24 sm:pb-12 text-center px-4">
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-4">
            Where Do{' '}
            <span className="bg-gradient-to-r from-emerald-500 to-cyan-500 bg-clip-text text-transparent">
              You
            </span>{' '}
            Stand?
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-2">
            Compare your income to people in 50+ countries. 
            See your exact percentile rank — instantly, anonymously.
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-600">
            100% client-side. Your income data never leaves your browser.
          </p>
        </section>

        {/* Calculator */}
        <section className="pb-16 sm:pb-24 px-4">
          <IncomeCalculator />
        </section>

        {/* How it works */}
        <section className="py-16 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="text-2xl font-bold text-center mb-10">How It Works</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
              {[
                { icon: '🌍', title: 'Pick a Country', desc: 'Choose from 50+ countries with World Bank median income data.' },
                { icon: '💰', title: 'Enter Your Income', desc: 'Annual income in USD. We never store or transmit your data.' },
                { icon: '📊', title: 'See Your Rank', desc: 'Instant percentile with animated chart. Share on social media.' },
              ].map((f) => (
                <div key={f.title} className="text-center">
                  <span className="text-4xl mb-4 block">{f.icon}</span>
                  <h3 className="font-semibold mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
