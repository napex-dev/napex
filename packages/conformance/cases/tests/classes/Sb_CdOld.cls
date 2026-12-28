// What Sb_CdOldTrg saw.
public class Sb_CdOld {
    public static Boolean enabled = false;
    public static List<String> seen = new List<String>();
    public static Boolean watching = false;

    public static void retitle(String title) {
        enabled = true;
        ContentVersion v = [SELECT Id FROM ContentVersion WHERE PathOnClient = 'sbold.txt' AND IsLatest = true];
        update new ContentVersion(Id = v.Id, Title = title);
    }

    public static void bytes(String data) {
        watching = true;
        ContentVersion v = [SELECT Id FROM ContentVersion WHERE PathOnClient = 'sbold.txt' AND IsLatest = true];
        ContentVersion change = new ContentVersion(Id = v.Id, Description = 'x');
        if (data != null) change.VersionData = Blob.valueOf(data);
        update change;
        watching = false;
    }

    public class Later implements Queueable {
        public void execute(QueueableContext context) {
            Sb_CdOld.retitle('job1');
            Sb_CdOld.retitle('job2');
            insert new Account(Name = String.join(Sb_CdOld.seen, ', '));
        }
    }
}
