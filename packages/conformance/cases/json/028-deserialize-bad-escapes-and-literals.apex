List<String> out = new List<String>();
for (String input : new List<String>{ '{"a":"\\q"}', '{"a":"\\u12"}', '{"a":tru}', '{"a":nul}', '{"a":01}', '{"a":+1}', '{"a":1.}', '{"a":.5}', '{"a":NaN}', '{"a":"tab\there"}', '["a",]', '{"a":1,}' }) {
  try { Object o = JSON.deserializeUntyped(input); out.add('[' + input + '] ok ' + o); } catch (Exception e) { out.add('[' + input + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
