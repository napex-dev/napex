List<String> out = new List<String>();
for (String input : new List<String>{ 'Internal Server Error', 'body', 'OK', 'Not Found', 'error', 'true1', 'nul' }) {
  try { Object o = JSON.deserializeUntyped(input); out.add('[' + input + '] ok ' + o); } catch (Exception e) { out.add('[' + input + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
