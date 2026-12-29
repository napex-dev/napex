// Whether a class may name the __Share type of a custom object whose default access is Public Read/Write.
public class Sb_SharesOfReadWrite {
    public static List<Sb_Hist__Share> rows() {
        return new List<Sb_Hist__Share>{ new Sb_Hist__Share(AccessLevel = 'Read') };
    }
}
// next class
public class Sb_SharesOfOpen {
    public static void run() {
        Sb_Open__Share row = new Sb_Open__Share();
    }
}
