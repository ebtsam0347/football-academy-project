from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('programs', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='academyprogram',
            name='quarterly_fee',
            field=models.DecimalField(blank=True, decimal_places=2, max_digits=10, null=True),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='annual_fee',
            field=models.DecimalField(blank=True, decimal_places=2, max_digits=10, null=True),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='quarterly_enabled',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='annual_enabled',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='admission_fee_enabled',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='admission_fee_amount',
            field=models.DecimalField(blank=True, decimal_places=2, max_digits=10, null=True),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='admission_fee_first_time_only',
            field=models.BooleanField(default=True),
        ),
        migrations.AddField(
            model_name='academyprogram',
            name='billing_cycle',
            field=models.CharField(
                choices=[
                    ('calendar', 'Calendar Month (1st of next month)'),
                    ('exact',    'Exact Date (same day next month)'),
                ],
                default='calendar',
                max_length=20,
            ),
        ),
    ]
