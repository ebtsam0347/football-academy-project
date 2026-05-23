from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('fees', '0003_cleanup_and_link_program'),
        ('programs', '0002_fee_plans'),
    ]

    operations = [
        migrations.CreateModel(
            name='Discount',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100)),
                ('code', models.CharField(blank=True, max_length=30, unique=True)),
                ('discount_type', models.CharField(
                    choices=[('percentage', 'Percentage (%)'), ('fixed', 'Fixed Amount (Rs.)')],
                    default='percentage',
                    max_length=15,
                )),
                ('value', models.DecimalField(decimal_places=2, max_digits=10)),
                ('applies_to_plan', models.CharField(
                    choices=[
                        ('all', 'All Plans'), ('monthly', 'Monthly Only'),
                        ('quarterly', 'Quarterly Only'), ('annual', 'Annual Only'),
                    ],
                    default='all',
                    max_length=15,
                )),
                ('applies_to_admission', models.BooleanField(default=False)),
                ('valid_from', models.DateField(blank=True, null=True)),
                ('valid_until', models.DateField(blank=True, null=True)),
                ('max_uses', models.PositiveIntegerField(blank=True, null=True)),
                ('times_used', models.PositiveIntegerField(default=0)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('program', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='discounts',
                    to='programs.academyprogram',
                )),
            ],
            options={'ordering': ['-created_at']},
        ),
    ]
