// Where a type is looked up again at run time: Type names, newInstance, JSON, a null argument, failed casts, a class with fields of both types.
public class Taker {
    public Schema.Location record;
    public System.Location point;
    public String take(Schema.Location l) { return 'object'; }
    public String take(System.Location l) { return 'class'; }
}
List<String> out = new List<String>();
out.add('forName bare ' + Type.forName('Location'));
out.add('forName Schema ' + Type.forName('Schema.Location'));
out.add('forName System ' + Type.forName('System.Location'));
out.add('forName Address ' + Type.forName('Address') + ' ' + Type.forName('Schema.Address'));
out.add('forName Document ' + Type.forName('Document') + ' ' + Type.forName('Dom.Document'));
out.add('getName ' + Schema.Location.class.getName() + ' ' + System.Location.class.getName() + ' ' + Dom.Document.class.getName());
out.add('equal ' + (Schema.Location.class == System.Location.class));
out.add('newInstance ' + Schema.Location.class.newInstance());
Schema.Location read = (Schema.Location) JSON.deserialize('{"Name":"L"}', Schema.Location.class);
out.add('json ' + read.Name);
List<Schema.Location> many = (List<Schema.Location>) JSON.deserialize('[{"Name":"L"}]', List<Schema.Location>.class);
out.add('json list ' + many[0].Name);
Taker t = (Taker) JSON.deserialize('{"record":{"Name":"R"}}', Taker.class);
out.add('json field ' + t.record.Name + ' ' + t.point);
t.point = Location.newInstance(1, 2);
out.add('field ' + t.point.getLatitude());
Schema.Location noRecord;
System.Location noPoint;
out.add('null ' + t.take(noRecord) + ' ' + t.take(noPoint));
Object o = new Schema.Location(Name = 'x');
try { System.Location l = (System.Location) o; } catch (TypeException e) { out.add(e.getMessage()); }
o = Location.newInstance(1, 2);
try { Schema.Location l = (Schema.Location) o; } catch (TypeException e) { out.add(e.getMessage()); }
Map<String, Schema.Location> byName = new Map<String, Schema.Location>{ 'a' => read };
out.add('map ' + byName.get('a').Name);
Object lists = many;
out.add('list instanceof ' + (lists instanceof List<Schema.Location>) + ' ' + (lists instanceof List<System.Location>));
for (String x : out) System.debug(x);
