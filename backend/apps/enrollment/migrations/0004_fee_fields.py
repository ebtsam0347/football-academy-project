from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('enrollment', '0003_enrollmentapplication_fee_at_enrollment_and_more'),
        ('fees', '0004_discount'),
        ('slots', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='enrollmentapplication',
            name='slot',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='enrollments',
                to='slots.timeslot',
            ),
        ),
        migrations.AddField(
            model_name='enrollmentapplication',
            name='fee_plan',
            field=models.CharField(
                choices=[
                    ('monthly', 'Monthly'),
                    ('quarterly', 'Quarterly'),
                    ('annual', 'Annual'),
                ],
                default='monthly',
                max_length=15,
            ),
        ),
        migrations.AddField(
            model_name='enrollmentapplication',
            name='selected_discount',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='applied_enrollments',
                to='fees.discount',
            ),
        ),
        migrations.AlterField(
            model_name='enrollmentapplication',
            name='fee_at_enrollment',
            field=models.DecimalField(
                blank=True, decimal_places=2,
                help_text='Program fee for selected plan, locked at enrollment',
                max_digits=10, null=True,
            ),
        ),
        migrations.AddField(
            model_name='enrollmentapplication',
            name='admission_fee_amount',
            field=models.DecimalField(blank=True, decimal_places=2, max_digits=10, null=True),
        ),
        migrations.AddField(
            model_name='enrollmentapplication',
            name='discount_amount',
            field=models.DecimalField(blank=True, decimal_places=2, max_digits=10, null=True),
        ),
        migrations.AddField(
            model_name='enrollmentapplication',
            name='total_fee',
            field=models.DecimalField(
                blank=True, decimal_places=2,
                help_text='Total payable = program fee + admission fee - discount',
                max_digits=10, null=True,
            ),
        ),
    ]
