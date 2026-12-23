@IsTest
public class Tst_ScheduleInner {
    public class PublicJob implements Schedulable {
        public void execute(SchedulableContext ctx) {
            insert new Account(Name = 'public inner of a test class');
        }
    }

    class HiddenJob implements Schedulable {
        public void execute(SchedulableContext ctx) {
            insert new Account(Name = 'private inner of a test class');
        }
    }

    static String ran(Schedulable job) {
        Test.startTest();
        System.schedule('Sb inner', '0 0 0 * * ?', job);
        Test.stopTest();
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account]) names.add(a.Name);
        return 'R: ' + String.join(names, ',') + ' state=' + [SELECT State FROM CronTrigger].State;
    }

    @IsTest
    static void innerOfAClass() {
        System.assert(false, ran(new Sb_SchedHolder.Job()));
    }

    @IsTest
    static void publicInnerOfTestClass() {
        System.assert(false, ran(new PublicJob()));
    }

    @IsTest
    static void privateInnerOfTestClass() {
        System.assert(false, ran(new HiddenJob()));
    }
}
