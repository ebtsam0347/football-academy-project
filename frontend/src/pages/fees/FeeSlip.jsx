import React from 'react';

const LOGO = '⚽';

export default function FeeSlip({ payment, student, onDownload, onNewPayment, onBack }) {
  if (!payment) {
    return (
      <div className="card text-center py-12 text-gray-400">
        <p>Payment information not available</p>
        <button onClick={onBack} className="btn-secondary mt-4">Go Back</button>
      </div>
    );
  }

  const isPaid = payment.status === 'paid';
  const amount = parseFloat(payment.amount || 0);
  const breakdown = {
    tuition_fee: parseFloat(payment.tuition_fee || 0),
    registration_fee: parseFloat(payment.registration_fee || 0),
    equipment_fee: parseFloat(payment.equipment_fee || 0),
    misc_charges: parseFloat(payment.misc_charges || 0),
    scholarship_discount: parseFloat(payment.scholarship_discount || 0),
  };
  const subtotal = breakdown.tuition_fee + breakdown.registration_fee + breakdown.equipment_fee + breakdown.misc_charges;

  const modeLabel = {
    cash:          '💵 Cash',
    bank_transfer: '🏦 Online Transfer',
  }[payment.payment_mode] || payment.payment_mode;

  return (
    <div className="space-y-4">
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <button onClick={onDownload} className="btn-primary flex items-center gap-2">
          ⬇ Download PDF
        </button>
        <button onClick={() => window.print()} className="btn-secondary flex items-center gap-2">
          🖨 Print
        </button>
        {onNewPayment && (
          <button onClick={onNewPayment} className="btn-success flex items-center gap-2">
            + New Payment
          </button>
        )}
        <button onClick={onBack} className="btn-secondary">← Back to Fees</button>
      </div>

      {/* Slip Preview */}
      <div className="card border-2 border-gray-200 max-w-2xl print:shadow-none print:border-0" id="fee-slip-preview">
        {/* Header */}
        <div className="text-center border-b-2 border-primary-800 pb-4 mb-4">
          <div className="text-4xl mb-1">{LOGO}</div>
          <h1 className="text-xl font-bold text-primary-800">Football Academy</h1>
          <p className="text-xs text-gray-500">123 Sports Complex, Lahore, Pakistan</p>
          <p className="text-xs text-gray-500">+92-300-1234567 | info@footballacademy.pk</p>
        </div>

        {/* PAID Badge */}
        {isPaid && (
          <div className="flex justify-center mb-4">
            <div className="border-4 border-green-500 rounded-xl px-8 py-2 rotate-[-5deg]">
              <p className="text-3xl font-black text-green-600 tracking-widest">PAID</p>
            </div>
          </div>
        )}

        {/* Slip Numbers */}
        <div className="grid grid-cols-2 gap-px bg-gray-200 border border-gray-200 rounded-xl overflow-hidden mb-4">
          {[
            ['Slip No.', payment.slip_number],
            ['Receipt No.', payment.receipt_number],
            ['Date', payment.paid_at ? new Date(payment.paid_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString()],
            ['Month', payment.month_display || (payment.month ? new Date(payment.month + '-01').toLocaleDateString('en', { month: 'long', year: 'numeric' }) : '-')],
          ].map(([k, v]) => (
            <div key={k} className="bg-gray-50 p-3">
              <p className="text-xs text-gray-400 uppercase tracking-wide">{k}</p>
              <p className="font-semibold text-gray-900 text-sm">{v || '-'}</p>
            </div>
          ))}
        </div>

        {/* Student Info */}
        <div className="mb-4">
          <div className="bg-primary-800 text-white text-xs font-semibold px-3 py-1.5 rounded-t-lg">
            STUDENT INFORMATION
          </div>
          <div className="grid grid-cols-2 gap-px bg-gray-200 border-x border-b border-gray-200 rounded-b-lg overflow-hidden">
            {[
              ['Student Name', payment.student_name || student?.student],
              ['Student ID', payment.student_id_code || student?.student_id],
              ['Program', student?.program || '-'],
              ['Level', student?.program_level || '-'],
            ].map(([k, v]) => (
              <div key={k} className="bg-white p-3">
                <p className="text-xs text-gray-400">{k}</p>
                <p className="font-medium text-gray-900 text-sm">{v || '-'}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fee Breakdown */}
        <div className="mb-4">
          <div className="bg-primary-800 text-white text-xs font-semibold px-3 py-1.5 rounded-t-lg">
            FEE BREAKDOWN
          </div>
          <table className="w-full text-sm border-x border-b border-gray-200 rounded-b-lg overflow-hidden">
            <tbody>
              {[
                { label: 'Tuition Fee', amount: breakdown.tuition_fee },
                { label: 'Registration Fee', amount: breakdown.registration_fee },
                { label: 'Equipment / Kit Fee', amount: breakdown.equipment_fee },
                { label: 'Miscellaneous Charges', amount: breakdown.misc_charges },
              ].map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-2 text-gray-600">{row.label}</td>
                  <td className="px-4 py-2 text-right font-mono">PKR {row.amount.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
              <tr className="bg-gray-100 border-t border-gray-200 font-semibold">
                <td className="px-4 py-2 text-gray-700">Sub Total</td>
                <td className="px-4 py-2 text-right font-mono">PKR {subtotal.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="bg-yellow-50 text-yellow-800">
                <td className="px-4 py-2">Scholarship / Discount</td>
                <td className="px-4 py-2 text-right font-mono">- PKR {breakdown.scholarship_discount.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="bg-green-100 font-bold text-green-800 border-t-2 border-green-300">
                <td className="px-4 py-3 text-base">TOTAL PAYABLE</td>
                <td className="px-4 py-3 text-right font-mono text-base">PKR {amount.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Payment Info */}
        <div className="mb-4">
          <div className="bg-primary-800 text-white text-xs font-semibold px-3 py-1.5 rounded-t-lg">
            PAYMENT INFORMATION
          </div>
          <div className="grid grid-cols-2 gap-px bg-gray-200 border-x border-b border-gray-200 rounded-b-lg overflow-hidden">
            {[
              ['Payment Method', modeLabel],
              ['Status', isPaid ? '✓ Paid' : payment.status],
              ['Transaction Ref', payment.transaction_ref || '-'],
              ['Paid At', payment.paid_at ? new Date(payment.paid_at).toLocaleString() : '-'],
            ].map(([k, v]) => (
              <div key={k} className="bg-white p-3">
                <p className="text-xs text-gray-400">{k}</p>
                <p className={`font-medium text-sm ${k === 'Status' && isPaid ? 'text-green-600' : 'text-gray-900'}`}>{v || '-'}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 pt-4 text-center">
          <p className="text-xs text-gray-400">This is a computer-generated slip. No signature required.</p>
          <p className="text-xs text-gray-400 mt-1">Football Academy — {new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  );
}
