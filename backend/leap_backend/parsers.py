import re
from rest_framework.parsers import JSONParser


def to_snake(value):
    if isinstance(value, list):
        return [to_snake(item) for item in value]
    if isinstance(value, dict):
        result = {}
        for key, item in value.items():
            snake = re.sub(r"(?<!^)(?=[A-Z])", "_", key).lower()
            result[snake] = to_snake(item)
        return result
    return value


class CamelCaseJSONParser(JSONParser):
    def parse(self, stream, media_type=None, parser_context=None):
        return to_snake(super().parse(stream, media_type, parser_context))
