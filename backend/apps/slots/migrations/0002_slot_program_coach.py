from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('slots', '0001_initial'),
        ('programs', '0003_simplify_fees'),
        ('coaches', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='timeslot',
            name='program',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='slots',
                to='programs.academyprogram',
            ),
        ),
        migrations.AddField(
            model_name='timeslot',
            name='coach',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='program_slots',
                to='coaches.coach',
            ),
        ),
    ]
