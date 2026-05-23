from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('fees', '0005_feeinvoice'),
        ('enrollment', '0005_simplify'),
    ]

    operations = [
        # Discount table and fee_plan column were already removed when this migration
        # first ran (before dependency order was corrected), so we update state only.
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.DeleteModel(name='Discount'),
                migrations.RemoveField(model_name='feeinvoice', name='fee_plan'),
            ],
        ),
    ]
