import io
import base64
from datetime import date
from django.conf import settings
from django.core.mail import EmailMessage
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (SimpleDocTemplate, Table, TableStyle,
                                 Paragraph, Spacer, HRFlowable)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.enums import TA_CENTER, TA_RIGHT


def generate_qr_base64(data: str) -> str:
    """Generate QR code as base64 PNG. Returns empty string if qrcode not installed."""
    try:
        import qrcode as qrcode_lib
        qr = qrcode_lib.QRCode(version=1, box_size=8, border=3,
                                error_correction=qrcode_lib.constants.ERROR_CORRECT_M)
        qr.add_data(data)
        qr.make(fit=True)
        img = qr.make_image(fill_color='black', back_color='white')
        buf = io.BytesIO()
        img.save(buf, format='PNG')
        return base64.b64encode(buf.getvalue()).decode()
    except Exception:
        return ''


def get_easypaisa_qr(amount, ref) -> str:
    merchant = getattr(settings, 'EASYPAISA_MERCHANT_NUMBER', '03001234567')
    name = getattr(settings, 'EASYPAISA_MERCHANT_NAME', 'Football Academy')
    data = (f"easypaisa://payment?merchant={merchant}"
            f"&amount={amount}&ref={ref}&name={name}")
    return generate_qr_base64(data)


def get_bank_transfer_qr(amount, ref) -> str:
    iban = getattr(settings, 'BANK_IBAN', 'PK36SCBL0000001123456702')
    acct_name = getattr(settings, 'BANK_ACCOUNT_NAME', 'Football Academy')
    bank = getattr(settings, 'BANK_NAME', 'Standard Chartered Bank')
    data = (f"RAAST/IBFT\nName: {acct_name}\nBank: {bank}\n"
            f"IBAN: {iban}\nAmount: PKR {amount}\nRef: {ref}")
    return generate_qr_base64(data)


def generate_fee_slip_pdf(payment) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                            rightMargin=20*mm, leftMargin=20*mm,
                            topMargin=15*mm, bottomMargin=15*mm)

    styles = getSampleStyleSheet()
    BLUE = colors.HexColor('#1e40af')
    LIGHT_BLUE = colors.HexColor('#dbeafe')
    GREEN = colors.HexColor('#16a34a')
    LIGHT_GREEN = colors.HexColor('#dcfce7')
    GRAY = colors.HexColor('#6b7280')
    LIGHT_GRAY = colors.HexColor('#f9fafb')

    title_style = ParagraphStyle('title', fontSize=20, fontName='Helvetica-Bold',
                                  textColor=BLUE, alignment=TA_CENTER, spaceAfter=2)
    sub_style = ParagraphStyle('sub', fontSize=10, fontName='Helvetica',
                                textColor=GRAY, alignment=TA_CENTER, spaceAfter=2)
    heading_style = ParagraphStyle('heading', fontSize=12, fontName='Helvetica-Bold',
                                    textColor=BLUE, spaceBefore=8, spaceAfter=4)

    elements = []

    academy_name = getattr(settings, 'ACADEMY_NAME', 'Football Academy')
    academy_address = getattr(settings, 'ACADEMY_ADDRESS', '')
    academy_phone = getattr(settings, 'ACADEMY_PHONE', '')
    academy_email = getattr(settings, 'ACADEMY_EMAIL', '')

    elements.append(Paragraph(academy_name, title_style))
    elements.append(Paragraph("Fee Payment Slip", sub_style))
    if academy_address:
        elements.append(Paragraph(academy_address, sub_style))
    elements.append(HRFlowable(width='100%', thickness=2, color=BLUE, spaceAfter=8))

    if payment.status == 'paid':
        paid_style = ParagraphStyle('paid', fontSize=22, fontName='Helvetica-Bold',
                                     textColor=GREEN, alignment=TA_CENTER, spaceAfter=4)
        elements.append(Paragraph("✓  PAID", paid_style))
        elements.append(Spacer(1, 3*mm))

    header_data = [
        ['Slip No:', payment.slip_number or '-', 'Receipt No:', payment.receipt_number or '-'],
        ['Date:', payment.paid_at.strftime('%d %b %Y') if payment.paid_at else str(date.today()),
         'Month:', payment.month.strftime('%B %Y') if payment.month else '-'],
    ]
    header_table = Table(header_data, colWidths=[30*mm, 65*mm, 30*mm, 45*mm])
    header_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('TEXTCOLOR', (0, 0), (0, -1), GRAY),
        ('TEXTCOLOR', (2, 0), (2, -1), GRAY),
        ('BACKGROUND', (0, 0), (-1, -1), LIGHT_GRAY),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#e5e7eb')),
        ('PADDING', (0, 0), (-1, -1), 5),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 5*mm))

    elements.append(Paragraph("Student Information", heading_style))
    student = payment.student
    program_name = '-'
    try:
        if payment.program:
            program_name = payment.program.title
    except Exception:
        pass

    student_data = [
        ['Student Name', student.full_name, 'Student ID', student.student_id],
        ['Parent / Guardian', student.parent_name, 'Phone', student.phone],
        ['Program', program_name, 'Gender', student.get_gender_display()],
        ['Address', student.address[:50], 'Status', student.get_status_display()],
    ]
    s_table = Table(student_data, colWidths=[38*mm, 62*mm, 30*mm, 40*mm])
    s_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('TEXTCOLOR', (0, 0), (0, -1), GRAY),
        ('TEXTCOLOR', (2, 0), (2, -1), GRAY),
        ('ROWBACKGROUNDS', (0, 0), (-1, -1), [colors.white, LIGHT_GRAY]),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#e5e7eb')),
        ('PADDING', (0, 0), (-1, -1), 5),
    ]))
    elements.append(s_table)
    elements.append(Spacer(1, 5*mm))

    elements.append(Paragraph("Fee Breakdown", heading_style))
    tuition = float(payment.tuition_fee or 0)
    reg = float(payment.registration_fee or 0)
    equip = float(payment.equipment_fee or 0)
    misc = float(payment.misc_charges or 0)
    discount = float(payment.scholarship_discount or 0)
    subtotal = tuition + reg + equip + misc
    total = float(payment.amount or 0)

    fee_data = [
        ['Description', 'Amount (PKR)'],
        ['Tuition Fee', f"PKR {tuition:,.2f}"],
        ['Registration Fee', f"PKR {reg:,.2f}"],
        ['Equipment / Kit Fee', f"PKR {equip:,.2f}"],
        ['Miscellaneous Charges', f"PKR {misc:,.2f}"],
        ['Sub Total', f"PKR {subtotal:,.2f}"],
        ['Scholarship / Discount', f"- PKR {discount:,.2f}"],
        ['TOTAL PAYABLE', f"PKR {total:,.2f}"],
    ]
    fee_table = Table(fee_data, colWidths=[120*mm, 50*mm])
    fee_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), BLUE),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, -3), (-1, -3), 'Helvetica-Bold'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -4), [colors.white, LIGHT_GRAY]),
        ('BACKGROUND', (0, -3), (-1, -3), colors.HexColor('#f0fdf4')),
        ('BACKGROUND', (0, -2), (-1, -2), colors.HexColor('#fef9c3')),
        ('BACKGROUND', (0, -1), (-1, -1), LIGHT_GREEN),
        ('TEXTCOLOR', (0, -1), (-1, -1), GREEN),
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#e5e7eb')),
        ('PADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(fee_table)
    elements.append(Spacer(1, 5*mm))

    elements.append(Paragraph("Payment Information", heading_style))
    mode_display = {
        'cash': 'Cash', 'card': 'Credit / Debit Card',
        'easypaisa': 'Easypaisa', 'bank_transfer': 'Bank Transfer (Raast/IBFT)'
    }.get(payment.payment_mode, payment.payment_mode or '-')

    pay_data = [
        ['Payment Method', mode_display, 'Status', payment.get_status_display()],
        ['Transaction Ref', payment.transaction_ref or '-', 'Paid At',
         payment.paid_at.strftime('%d %b %Y %H:%M') if payment.paid_at else '-'],
    ]
    pay_table = Table(pay_data, colWidths=[38*mm, 62*mm, 30*mm, 40*mm])
    pay_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('TEXTCOLOR', (0, 0), (0, -1), GRAY),
        ('TEXTCOLOR', (2, 0), (2, -1), GRAY),
        ('ROWBACKGROUNDS', (0, 0), (-1, -1), [colors.white, LIGHT_GRAY]),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#e5e7eb')),
        ('PADDING', (0, 0), (-1, -1), 5),
    ]))
    elements.append(pay_table)
    elements.append(Spacer(1, 8*mm))

    elements.append(HRFlowable(width='100%', thickness=1, color=colors.HexColor('#e5e7eb'), spaceAfter=4))
    footer_txt = f"{academy_name}  |  {academy_phone}  |  {academy_email}"
    elements.append(Paragraph(footer_txt,
                               ParagraphStyle('foot', fontSize=8, textColor=GRAY, alignment=TA_CENTER)))
    elements.append(Paragraph("This is a computer-generated slip.",
                               ParagraphStyle('foot2', fontSize=7, textColor=GRAY, alignment=TA_CENTER)))

    doc.build(elements)
    buffer.seek(0)
    return buffer


def send_fee_confirmation_email(payment):
    if not payment.student.email:
        return False
    try:
        pdf_buffer = generate_fee_slip_pdf(payment)
        email = EmailMessage(
            subject=f"Fee Payment Confirmed — {payment.slip_number}",
            body=(
                f"Dear {payment.student.full_name},\n\n"
                f"Your payment of PKR {float(payment.amount):,.2f} has been confirmed.\n\n"
                f"Slip Number: {payment.slip_number}\n"
                f"Receipt Number: {payment.receipt_number}\n"
                f"Month: {payment.month.strftime('%B %Y')}\n"
                f"Payment Method: {payment.get_payment_mode_display()}\n"
                f"Transaction Ref: {payment.transaction_ref or '-'}\n\n"
                f"Please find your fee slip attached.\n\n"
                f"Regards,\n{getattr(settings, 'ACADEMY_NAME', 'Football Academy')}"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[payment.student.email],
        )
        email.attach(
            f"fee_slip_{payment.slip_number}.pdf",
            pdf_buffer.getvalue(),
            'application/pdf'
        )
        email.send(fail_silently=True)
        payment.email_sent = True
        payment.save(update_fields=['email_sent'])
        return True
    except Exception:
        return False
