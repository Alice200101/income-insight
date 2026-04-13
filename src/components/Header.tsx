import Link from 'next/link';

export default function Header() {
  return (
    <header className="w-full border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <span className="text-xl">📊</span>
          <span className="text-lg font-bold group-hover:text-emerald-500 transition-colors">
            IncomeInsight
          </span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/" className="font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
            Calculator
          </Link>
          <Link href="/privacy" className="font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
            Privacy
          </Link>
        </nav>
      </div>
    </header>
  );
}
