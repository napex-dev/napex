// Schema.Location is the standard object, next to the class System.Location, which a bare Location means: new, fields, a List, a Map, casts, instanceof, class literals, tokens, overloads.
public class Taker {
    public String take(Schema.Location l) { return 'object'; }
    public String take(System.Location l) { return 'class'; }
    public String takeAll(List<Schema.Location> l) { return 'objects ' + l.size(); }
}
List<String> out = new List<String>();
Schema.Location a = new Schema.Location(Name = 'Location 1');
out.add('new ' + a);
out.add('name ' + a.Name);
a.Name = 'Location 2';
out.add('set ' + a.Name + ' ' + a.get('Name'));
out.add('empty ' + new Schema.Location());
out.add('type ' + a.getSObjectType());
List<Schema.Location> many = new List<Schema.Location>{ a, new Schema.Location(Name = 'Location 3') };
out.add('list ' + many);
out.add('element ' + many[1].Name);
for (Schema.Location l : many) out.add('loop ' + l.Name);
List<SObject> records = many;
out.add('as SObjects ' + records.size());
Map<Id, Schema.Location> byId = new Map<Id, Schema.Location>();
out.add('map ' + byId.size());
SObject s = a;
out.add('cast ' + ((Schema.Location) s).Name);
Object o = a;
out.add('instanceof object ' + (o instanceof Schema.Location));
out.add('instanceof class ' + (o instanceof System.Location));
out.add('instanceof bare ' + (o instanceof Location));
Object c = System.Location.newInstance(1, 2);
out.add('class instanceof object ' + (c instanceof Schema.Location));
out.add('class instanceof bare ' + (c instanceof Location));
Location bare = Location.newInstance(1, 2);
System.Location qualified = bare;
out.add('bare is the class ' + qualified.getLatitude());
List<Location> bares = new List<Location>{ bare };
List<System.Location> qualifieds = bares;
out.add('bare list ' + qualifieds.size());
out.add('literals ' + Schema.Location.class + ' ' + System.Location.class + ' ' + Location.class);
out.add('token ' + Schema.Location.SObjectType);
out.add('field ' + Schema.Location.Name);
Taker t = new Taker();
out.add('overload ' + t.take(a) + ' ' + t.take(bare));
out.add('list parameter ' + t.takeAll(many));
Schema.Location none = null;
out.add('null ' + none);
for (String x : out) System.debug(x);
