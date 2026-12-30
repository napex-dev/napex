// How JSON writes a Datetime field of an SObject (Z or +0000): set in memory and queried, alone and held by other values, beside a Datetime of its own.
public class Holder {
    public Sb_Child__c record;
    public Datetime at;
    public List<Sb_Child__c> records;
}
public class Bare {
    public Datetime at;
}
public class Deep {
    public List<Datetime> listed;
    public Map<String, Datetime> mapped;
    public Object loose;
    public Bare nested;
    public Deep() {}
    public Deep(List<Datetime> listed, Map<String, Datetime> mapped, Object loose, Bare nested) {
        this.listed = listed;
        this.mapped = mapped;
        this.loose = loose;
        this.nested = nested;
    }
}
public class Out {
    public void say(String label, Object value) {
        try {
            String plain = JSON.serialize(value);
            JSONGenerator g = JSON.createGenerator(false);
            g.writeObject(value);
            print(label + ' serialize', plain);
            print(label + ' pretty', JSON.serializePretty(value));
            print(label + ' writeObject', g.getAsString());
        } catch (Exception e) {
            System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
    public void print(String label, String text) {
        System.debug(label + ' ' + text.replaceAll('[a-zA-Z0-9]{15}[A-Z0-5]{3}', 'ID').replaceAll('202\\d-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d', 'NOW').replaceAll('\\s*\n\\s*', ' '));
    }
}
Out o = new Out();
Datetime at = Datetime.newInstanceGmt(2031, 3, 10, 5, 6, 7);
Datetime ms = Datetime.newInstance(at.getTime() + 89);

Sb_Child__c built = new Sb_Child__c(At__c = at);
o.say('constructor custom', built);
Sb_Child__c assigned = new Sb_Child__c();
assigned.At__c = ms;
o.say('assigned custom with millis', assigned);
Sb_Child__c viaPut = new Sb_Child__c();
viaPut.put('At__c', at);
o.say('put custom', viaPut);
o.say('constructor standard', new Task(ReminderDateTime = at));
Task task = new Task();
task.ReminderDateTime = at;
o.say('assigned standard', task);
o.say('event', new Event(StartDateTime = at, EndDateTime = at.addHours(1), ActivityDateTime = at));
o.say('null field', new Sb_Child__c(At__c = null));
o.say('deserialized from Z', (SObject) JSON.deserialize('{"attributes":{"type":"Sb_Child__c"},"At__c":"2031-03-10T05:06:07.000Z","CreatedDate":"2031-03-10T05:06:07.000Z"}', Sb_Child__c.class));

o.say('list', new List<Sb_Child__c>{ built });
o.say('object list with a datetime after', new List<Object>{ built, at, new Bare() });
o.say('datetime then sobject', new List<Object>{ at, built, at });
o.say('parent', new Sb_Hist__c(Name = 'kid', When__c = at, Self__r = new Sb_Hist__c(Name = 'mum', When__c = ms)));
Holder h = new Holder();
h.record = built;
h.at = at;
h.records = new List<Sb_Child__c>{ built };
o.say('apex class', h);
o.say('map value', new Map<String, Object>{ 'record' => built, 'at' => at });
Bare b = new Bare();
b.at = at;
o.say('bare datetime', at);
o.say('bare datetime with millis', ms);
o.say('datetime in apex class', b);
o.say('datetime list', new List<Datetime>{ at });
o.say('field read from the record', built.At__c);
o.say('populated fields map', built.getPopulatedFieldsAsMap());

delete [SELECT Id FROM Sb_Parent__c WHERE Name = 'sbj156'];
delete [SELECT Id FROM Sb_Hist__c WHERE Name IN ('sbj156 mum', 'sbj156 kid')];
delete [SELECT Id FROM Task WHERE Subject = 'sbj156'];
Savepoint before = Database.setSavepoint();
Sb_Parent__c top = new Sb_Parent__c(Name = 'sbj156');
insert top;
insert new Sb_Child__c(Parent__c = top.Id, At__c = at, Kind__c = 'sbj156');
Sb_Hist__c mum = new Sb_Hist__c(Name = 'sbj156 mum', When__c = ms);
insert mum;
insert new Sb_Hist__c(Name = 'sbj156 kid', When__c = at, Self__c = mum.Id);
insert new Task(Subject = 'sbj156', ReminderDateTime = at, IsReminderSet = true);

Sb_Child__c got = [SELECT At__c, CreatedDate, LastModifiedDate, SystemModstamp FROM Sb_Child__c WHERE Kind__c = 'sbj156'];
o.say('queried custom and system', got);
o.say('queried standard', [SELECT ReminderDateTime, CreatedDate FROM Task WHERE Subject = 'sbj156']);
o.say('queried list', [SELECT At__c FROM Sb_Child__c WHERE Kind__c = 'sbj156']);
o.say('queried parent', [SELECT When__c, Self__r.When__c, Self__r.CreatedDate FROM Sb_Hist__c WHERE Name = 'sbj156 kid']);
o.say('queried children', [SELECT Name, (SELECT At__c, CreatedDate FROM Children__r) FROM Sb_Parent__c WHERE Id = :top.Id]);
o.say('queried field read', got.At__c);
o.say('queried populated fields map', got.getPopulatedFieldsAsMap());
o.say('aggregate', [SELECT MIN(At__c) low, MAX(CreatedDate) high FROM Sb_Child__c WHERE Kind__c = 'sbj156']);
got.At__c = ms;
o.say('queried then assigned', got);

Deep d = new Deep();
d.listed = new List<Datetime>{ at };
d.mapped = new Map<String, Datetime>{ 'k' => at };
d.loose = at;
d.nested = b;
o.say('class holding a list', new Deep(d.listed, null, null, null));
o.say('class holding a map', new Deep(null, d.mapped, null, null));
o.say('class holding an Object', new Deep(null, null, at, null));
o.say('class holding a class', new Deep(null, null, null, b));
o.say('class in a list', new List<Bare>{ b });
o.say('class then datetime', new List<Object>{ b, at });
o.say('list in a map', new Map<String, Object>{ 'l' => new List<Object>{ at } });
List<Object> one = new List<Object>{ at };
Map<String, Object> keyed = new Map<String, Object>{ 'k' => at };
o.say('list in a list', new List<Object>{ one });
o.say('list in a list then datetime', new List<Object>{ one, at });
o.say('map in a list', new List<Object>{ keyed });
o.say('map in a map', new Map<String, Object>{ 'm' => keyed });
o.say('list three deep', new List<Object>{ new List<Object>{ one } });
o.say('set', new Set<Datetime>{ at });
o.say('set in a list', new List<Object>{ new Set<Datetime>{ at } });
o.say('typed list in a list', new List<List<Datetime>>{ new List<Datetime>{ at } });
o.say('map list beside a datetime', new Map<String, Object>{ 'a' => one, 'b' => at });
o.say('array of datetimes', new Datetime[]{ at, ms });
JSONGenerator w = JSON.createGenerator(false);
w.writeStartObject();
w.writeDateTimeField('writeDateTimeField', at);
w.writeObjectField('datetime', at);
w.writeObjectField('record', built);
w.writeObjectField('class', b);
w.writeObjectField('list', new List<Datetime>{ at });
w.writeFieldName('writeDateTime');
w.writeDateTime(at);
w.writeFieldName('after');
w.writeObject(at);
w.writeEndObject();
o.print('generator fields', w.getAsString());
Database.rollback(before);
