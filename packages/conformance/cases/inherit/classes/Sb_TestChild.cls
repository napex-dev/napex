public class Sb_TestChild extends Sb_TestBase {
    public static Boolean running() { return Test.isRunningTest(); }
    public Boolean instanceName() { return Test.name() == 'factory'; }
}
