public class Exc_Init {
    public static String fieldTrace = new Exc_AppException('field').getStackTraceString();
    public static String blockTrace;
    public String instanceTrace = new Exc_AppException('instance').getStackTraceString();
    public String blockInstanceTrace;

    static {
        blockTrace = new Exc_AppException('block').getStackTraceString();
    }

    {
        blockInstanceTrace = new Exc_AppException('instance block').getStackTraceString();
    }
}
