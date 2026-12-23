public class Reply { public String status; }
List<String> out = new List<String>();
for (String input : new List<String>{ 'Internal Server Error', 'body', '<html></html>', 'status' }) {
  try { Object o = JSON.deserialize(input, Reply.class); out.add('[' + input + '] ok ' + o); } catch (Exception e) { out.add('[' + input + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { Object o = JSON.deserialize(input, Map<String, Object>.class); out.add('map [' + input + '] ok ' + o); } catch (Exception e) { out.add('map [' + input + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
