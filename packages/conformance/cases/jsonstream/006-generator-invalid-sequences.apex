List<String> names = new List<String>{
  'writeString in object', 'writeNumber in object', 'writeNull in object', 'writeStartObject in object',
  'writeStartArray in object', 'writeEndArray in object', 'writeEndObject at root', 'writeEndArray at root',
  'writeEndObject in array', 'writeFieldName at root', 'writeFieldName in array', 'writeFieldName twice',
  'writeEndObject after fieldName', 'writeStringField at root', 'writeStringField in array', 'writeObject in object',
  'writeBoolean in object', 'writeDate in object', 'writeStringField after fieldName', 'writeStartObject after fieldName',
  'writeEndArray after fieldName', 'writeNumber after close', 'writeEndObject twice'
};
for (Integer i = 0; i < names.size(); i++) {
  JSONGenerator g = JSON.createGenerator(false);
  try {
    if (i == 0) { g.writeStartObject(); g.writeString('x'); }
    else if (i == 1) { g.writeStartObject(); g.writeNumber(1); }
    else if (i == 2) { g.writeStartObject(); g.writeNull(); }
    else if (i == 3) { g.writeStartObject(); g.writeStartObject(); }
    else if (i == 4) { g.writeStartObject(); g.writeStartArray(); }
    else if (i == 5) { g.writeStartObject(); g.writeEndArray(); }
    else if (i == 6) { g.writeEndObject(); }
    else if (i == 7) { g.writeEndArray(); }
    else if (i == 8) { g.writeStartArray(); g.writeEndObject(); }
    else if (i == 9) { g.writeFieldName('a'); }
    else if (i == 10) { g.writeStartArray(); g.writeFieldName('a'); }
    else if (i == 11) { g.writeStartObject(); g.writeFieldName('a'); g.writeFieldName('b'); }
    else if (i == 12) { g.writeStartObject(); g.writeFieldName('a'); g.writeEndObject(); }
    else if (i == 13) { g.writeStringField('a', 'b'); }
    else if (i == 14) { g.writeStartArray(); g.writeStringField('a', 'b'); }
    else if (i == 15) { g.writeStartObject(); g.writeObject(new List<Integer>{ 1 }); }
    else if (i == 16) { g.writeStartObject(); g.writeBoolean(true); }
    else if (i == 17) { g.writeStartObject(); g.writeDate(Date.newInstance(2024, 1, 1)); }
    else if (i == 18) { g.writeStartObject(); g.writeFieldName('a'); g.writeStringField('b', 'c'); }
    else if (i == 19) { g.writeStartObject(); g.writeFieldName('a'); g.writeStartObject(); g.writeEndObject(); }
    else if (i == 20) { g.writeStartObject(); g.writeFieldName('a'); g.writeEndArray(); }
    else if (i == 21) { g.writeStartArray(); g.writeEndArray(); g.writeNumber(1); }
    else if (i == 22) { g.writeStartObject(); g.writeEndObject(); g.writeEndObject(); }
    System.debug(names[i] + ' => ok [' + g.getAsString() + ']');
  } catch (Exception e) {
    System.debug(names[i] + ' => ' + e.getTypeName() + ': ' + e.getMessage());
  }
}
