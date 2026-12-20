from tortoise import fields
from tortoise.models import Model


class User(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(max_length=100)
    email = fields.CharField(max_length=150, unique=True,null=True)   
    clerk_id=fields.CharField(max_length=150, unique=True)

    class Meta:
        table = "users"



