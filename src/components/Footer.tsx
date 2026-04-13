import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="w-full border-t border-gray-100 dark:border-gray-800 py-8 mt-auto">
      <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400 dark:text-gray-600">
        <p>&copy; {new Date().getFullYear()} IncomeInsight. Free &amp; anonymous.</p>
        <div className="flex items-center gap-3">
          <Link href="/privacy" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">Privacy</Link>
          <span>·</span>
          <span>Data: World Bank / OECD 2024</span>
        </div>
      </div>
    </footer>
  );
}
