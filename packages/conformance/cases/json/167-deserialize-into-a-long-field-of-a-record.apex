// Values inside and outside Long in a Long field: of a record, an SObject, an event, a parent, a child and a polymorphic parent's record.
for (String n : new List<String>{ '5', '2147483648', '9223372036854775807', '-9223372036854775808', '9223372036854775808', '-9223372036854775809', '20000000000000000000', '1.5', '-1.9', '1e3', '1e10', '9.3e18', '1e30', '-1e30', '"5"', '"-5"', '"+5"', '" 5"', '"1.5"', '"abc"', '"9223372036854775807"', '"9223372036854775808"', '""', '" "' }) {
  String file = '{"attributes":{"type":"ContentVersion"},"ContentSizeLong":' + n + '}';
  String document = '{"attributes":{"type":"ContentDocument"},"ContentSizeLong":' + n + '}';
  Map<String, String> inputs = new Map<String, String>{
    'bare' => '{"ContentSizeLong":' + n + '}',
    'typed' => file,
    'event' => '{"FailureCount":' + n + '}',
    'parent' => '{"attributes":{"type":"ContentVersion"},"ContentDocument":' + document + '}',
    'child' => '{"attributes":{"type":"ContentDocument"},"ContentVersions":{"totalSize":1,"done":true,"records":[' + file + ']}}',
    'polymorphic' => '{"attributes":{"type":"FeedItem"},"Parent":' + document + '}'
  };
  for (String shape : new List<String>{ 'bare', 'typed', 'event', 'parent', 'child', 'polymorphic' }) {
    for (Boolean loose : new List<Boolean>{ false, true }) {
      if (loose && (shape == 'bare' || shape == 'event')) continue;
      if (loose && shape == 'polymorphic' && n.startsWith('"') && n != '"5"') continue;
      String out = (loose ? 'SObject ' : '') + shape + ' ' + n + ' ';
      try {
        Type t = loose ? SObject.class : shape == 'event' ? AnalyticsTaskStatusEvent.class : shape == 'child' ? ContentDocument.class : shape == 'polymorphic' ? FeedItem.class : ContentVersion.class;
        SObject held = (SObject) JSON.deserialize(inputs.get(shape), t);
        if (shape == 'parent') held = held.getSObject('ContentDocument');
        if (shape == 'child') held = held.getSObjects('ContentVersions')[0];
        if (shape == 'polymorphic') held = held.getSObject('Parent');
        Object value = held.get(shape == 'event' ? 'FailureCount' : 'ContentSizeLong');
        out += '[' + value + '] Long ' + (value instanceof Long);
      } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
      System.debug(out);
    }
  }
}
