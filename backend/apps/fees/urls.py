from django.urls import path
from .views import (
    calculate_fee, initiate_payment, confirm_payment,
    payment_detail, fee_slip_pdf,
    pending_fees, fee_summary, admin_payments,
    InvoiceListView, InvoiceDetailView, InvoiceMarkPaidView,
    generate_subscriptions, subscription_list, subscription_status,
    mark_subscription_paid,
)

urlpatterns = [
    # Fee calculation & payment flow
    path('calculate/',               calculate_fee,    name='calculate-fee'),
    path('initiate/',                initiate_payment, name='initiate-payment'),
    path('confirm/<int:payment_id>/', confirm_payment, name='confirm-payment'),

    # Payment records
    path('payments/',               admin_payments,  name='admin-payments'),
    path('payments/<int:pk>/',      payment_detail,  name='payment-detail'),
    path('payments/<int:pk>/slip/', fee_slip_pdf,    name='fee-slip'),

    # Summaries
    path('pending/', pending_fees, name='pending-fees'),
    path('summary/', fee_summary,  name='fee-summary'),

    # Invoices
    path('invoices/',               InvoiceListView.as_view(),       name='invoice-list'),
    path('invoices/<int:pk>/',      InvoiceDetailView.as_view(),     name='invoice-detail'),
    path('invoices/<int:pk>/paid/', InvoiceMarkPaidView.as_view(),   name='invoice-mark-paid'),

    # Subscriptions
    path('subscriptions/',                          subscription_list,        name='subscription-list'),
    path('subscriptions/generate/',                 generate_subscriptions,   name='generate-subscriptions'),
    path('subscriptions/status/',                   subscription_status,      name='subscription-status'),
    path('subscriptions/<int:pk>/pay/',             mark_subscription_paid,   name='subscription-pay'),
]
