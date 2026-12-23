@IsTest
private class Tst_CronInvalid {
    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    static String tryCron(String cron) {
        try {
            Id id = System.schedule('Tst invalid ' + cron, cron, new Job());
            return 'scheduled';
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void bothDayFieldsQuestionMark() {
        System.assertEquals('x', tryCron('0 0 2 ? * ?'));
    }

    @IsTest
    static void bothDayFieldsGiven() {
        System.assertEquals('x', tryCron('0 0 2 1 * 2'));
    }

    @IsTest
    static void neitherDayFieldQuestionMark() {
        System.assertEquals('x', tryCron('0 0 2 * * *'));
    }

    @IsTest
    static void tooFewFields() {
        System.assertEquals('x', tryCron('0 0 2 * *'));
    }

    @IsTest
    static void tooManyFields() {
        System.assertEquals('x', tryCron('0 0 2 * * ? 2099 1'));
    }

    @IsTest
    static void minuteOutOfRange() {
        System.assertEquals('x', tryCron('0 61 2 * * ?'));
    }

    @IsTest
    static void hourOutOfRange() {
        System.assertEquals('x', tryCron('0 0 25 * * ?'));
    }

    @IsTest
    static void dayStarWeekdayNumber() {
        System.assertEquals('x', tryCron('0 0 2 * * 3'));
    }

    @IsTest
    static void dayQuestionWeekdayNumber() {
        System.assertEquals('x', tryCron('0 0 2 ? * 3'));
    }

    @IsTest
    static void emptyExpression() {
        System.assertEquals('x', tryCron(''));
    }

    @IsTest
    static void nullExpression() {
        System.assertEquals('x', tryCron(null));
    }
}
