public class Sb_UndoBatch implements Database.Batchable<String> {
    String tag;

    public Sb_UndoBatch(String tag) {
        this.tag = tag;
    }

    public Iterable<String> start(Database.BatchableContext c) {
        return new List<String>{ tag };
    }

    public void execute(Database.BatchableContext c, List<String> scope) {
        insert new Account(Name = 'Sbja ran ' + tag);
    }

    public void finish(Database.BatchableContext c) {}
}
