public class Exc_Service {
    public class ServiceException extends Exception {}

    public static void fail(String why) {
        throw new ServiceException(why);
    }

    public static Integer depth(Integer n) {
        if (n == 0) {
            throw new ServiceException('bottom');
        }
        return depth(n - 1);
    }

    public static String guarded(Boolean boom) {
        try {
            if (boom) {
                fail('guarded');
            }
            return 'ok';
        } finally {
            System.debug('finally in guarded');
        }
    }
}
