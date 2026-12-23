public class Ovl_Holder {
    public class Item {
        public String name;
        public Item(String name) { this.name = name; }
    }

    public List<String> log = new List<String>();

    public Ovl_Holder add(List<Item> items) { log.add('items ' + items.size()); return this; }
    public Ovl_Holder add(List<String> names) { log.add('names ' + names.size()); return this; }
    public Ovl_Holder add(String name) { log.add('name ' + name); return this; }

    public static String put(String id, SObject record) { return 'record ' + (record == null ? 'null' : 'set'); }
    public static String put(String id, List<SObject> records) { return 'records ' + (records == null ? 'null' : String.valueOf(records.size())); }
    public static String put(String id, Integer count) { return 'count ' + count; }
}
