import boto3
from pathlib import Path
from .config import S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY, S3_SECRET_KEY

s3 = boto3.client('s3', endpoint_url=S3_ENDPOINT, region_name=S3_REGION,
                  aws_access_key_id=S3_ACCESS_KEY, aws_secret_access_key=S3_SECRET_KEY)

def upload_file(bucket: str, key: str, path: Path):
    s3.upload_file(str(path), bucket, key)
    head = s3.head_object(Bucket=bucket, Key=key)
    return { 'etag': head['ETag'].strip('"'), 'size': head['ContentLength'], 'content_type': head['ContentType'] }