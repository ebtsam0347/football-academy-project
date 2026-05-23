"""
Migration 0003: Remove unused fee models (Program, FeeSchedule, StudentProgram,
FeeStructure) and replace the fee_structure/fee_schedule FKs on Payment with
a direct FK to programs.AcademyProgram.
"""
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('fees', '0002_feeschedule_program_and_more'),
        ('programs', '0001_initial'),
    ]

    operations = [
        # 1. Drop the FK columns that reference the soon-to-be-deleted tables
        migrations.RemoveField(model_name='payment', name='fee_structure'),
        migrations.RemoveField(model_name='payment', name='fee_schedule'),

        # 2. Add direct link to AcademyProgram
        migrations.AddField(
            model_name='payment',
            name='program',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='fee_payments',
                to='programs.academyprogram',
            ),
        ),

        # 3. Remove dependent models first (child before parent)
        migrations.DeleteModel(name='StudentProgram'),
        migrations.DeleteModel(name='FeeSchedule'),
        migrations.DeleteModel(name='FeeStructure'),
        migrations.DeleteModel(name='Program'),
    ]
