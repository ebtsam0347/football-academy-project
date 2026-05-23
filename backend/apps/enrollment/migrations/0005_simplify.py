from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('enrollment', '0004_fee_fields'),
        ('fees', '0005_feeinvoice'),
    ]

    operations = [
        # Remove discount-related fields before Discount model is deleted
        migrations.RemoveField(model_name='enrollmentapplication', name='selected_discount'),
        migrations.RemoveField(model_name='enrollmentapplication', name='fee_plan'),
        migrations.RemoveField(model_name='enrollmentapplication', name='discount_amount'),
        # Update fee_at_enrollment help text
        migrations.AlterField(
            model_name='enrollmentapplication',
            name='fee_at_enrollment',
            field=models.DecimalField(
                blank=True, decimal_places=2,
                help_text='Monthly fee locked from the program at enrollment',
                max_digits=10, null=True,
            ),
        ),
        # Add admission_fee_amount help text
        migrations.AlterField(
            model_name='enrollmentapplication',
            name='admission_fee_amount',
            field=models.DecimalField(
                blank=True, decimal_places=2,
                help_text='Admission fee charged at enrollment (0 if waived)',
                max_digits=10, null=True,
            ),
        ),
        # Add total_fee help text
        migrations.AlterField(
            model_name='enrollmentapplication',
            name='total_fee',
            field=models.DecimalField(
                blank=True, decimal_places=2,
                help_text='Total payable = monthly fee + admission fee',
                max_digits=10, null=True,
            ),
        ),
    ]
