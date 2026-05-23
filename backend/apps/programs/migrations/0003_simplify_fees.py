from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('programs', '0002_fee_plans'),
    ]

    operations = [
        # Remove quarterly/annual plan fields
        migrations.RemoveField(model_name='academyprogram', name='quarterly_fee'),
        migrations.RemoveField(model_name='academyprogram', name='annual_fee'),
        migrations.RemoveField(model_name='academyprogram', name='quarterly_enabled'),
        migrations.RemoveField(model_name='academyprogram', name='annual_enabled'),
        # Replace first-time-only boolean with waiver months
        migrations.RemoveField(model_name='academyprogram', name='admission_fee_first_time_only'),
        migrations.AddField(
            model_name='academyprogram',
            name='admission_fee_waiver_months',
            field=models.PositiveIntegerField(
                blank=True, null=True,
                help_text='Waive admission fee for this many months after program creation (0 or blank = no waiver)'
            ),
        ),
    ]
