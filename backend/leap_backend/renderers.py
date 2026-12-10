import re
from rest_framework.renderers import JSONRenderer


def to_camel(value):
    if isinstance(value, list):
        return [to_camel(item) for item in value]
    if isinstance(value, dict):
        result = {}
        for key, item in value.items():
            head, *tail = key.split("_")
            camel = head + "".join(word.capitalize() for word in tail)
            result[camel] = to_camel(item)
        return result
    return value


class CamelCaseJSONRenderer(JSONRenderer):
    def render(self, data, accepted_media_type=None, renderer_context=None):
        return super().render(to_camel(data), accepted_media_type, renderer_context)
