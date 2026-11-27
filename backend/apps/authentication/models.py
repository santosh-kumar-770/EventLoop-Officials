from django.db import models

# Authentication app doesn't need its own models.
# We use Django's built-in User model and store
# additional user information in apps.users.Profile.