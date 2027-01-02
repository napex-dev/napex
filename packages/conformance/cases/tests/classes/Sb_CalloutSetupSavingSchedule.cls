public class Sb_CalloutSetupSavingSchedule implements Schedulable {
    public void execute(SchedulableContext context) {
        insert new Account(Name = 'c');
    }
}
