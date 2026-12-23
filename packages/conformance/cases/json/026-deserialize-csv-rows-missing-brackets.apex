public class Row { public List<String> cells; }
public class CsvData { public List<Row> rows; }
List<String> out = new List<String>();
String data = '"rows":[' +
  '{"cells":"John","Doe","555-888-8888","jdoe@example.com","Mr.","MVP"]},' +
  '{"cells":["Sarah","Smith","555-888-8889","ssmith@example.com","Ms.","Dr."}';
try { Object o = JSON.deserialize(data, CsvData.class); out.add('csv ok ' + o); } catch (Exception e) { out.add('csv ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Object o = JSON.deserializeUntyped(data); out.add('csv untyped ok ' + o); } catch (Exception e) { out.add('csv untyped ' + e.getTypeName() + ': ' + e.getMessage()); }
String braced = '{' + data + '}';
try { Object o = JSON.deserialize(braced, CsvData.class); out.add('braced ok ' + o); } catch (Exception e) { out.add('braced ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
