import { Link } from 'react-router-dom';
import { XCircle, ArrowLeft, CreditCard } from 'lucide-react';

export default function CheckoutCancelPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
          <XCircle size={28} className="text-slate-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Checkout Cancelled</h2>
          <p className="text-slate-500 mt-1 text-sm">
            No payment was made. You can go back and try again whenever you are ready.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
          <Link
            to="/checkout"
            className="flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm py-3 px-6 rounded-xl transition-colors"
          >
            <CreditCard size={15} /> View Plans
          </Link>
          <Link
            to="/portal"
            className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm py-3 px-6 rounded-xl transition-colors"
          >
            <ArrowLeft size={15} /> Back to Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
