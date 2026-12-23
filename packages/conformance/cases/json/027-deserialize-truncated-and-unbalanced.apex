List<String> out = new List<String>();
for (String input : new List<String>{ '{', '[', '{"a"', '{"a":', '{"a":1', '{"a":1,', '[1,', '[1', '{"a":"x', '{"a":1}}', '[1]]', '{"a":1} x', '{a:1}', '{"a" 1}', '{"a":1 "b":2}', '[1 2]', '{"a":}', '{,}', '[,]' }) {
  try { Object o = JSON.deserializeUntyped(input); out.add('[' + input + '] ok ' + o); } catch (Exception e) { out.add('[' + input + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
