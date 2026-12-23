public class Sb_SchedHolder {
    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {
            insert new Account(Name = 'Sb inner of a class');
        }
    }
}
