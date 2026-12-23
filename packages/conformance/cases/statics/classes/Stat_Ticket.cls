public class Stat_Ticket {
    public static Integer issued = 0;
    public Integer num;

    public Stat_Ticket() {
        issued++;
        num = issued;
    }

    public static Integer count() {
        return issued;
    }
}
