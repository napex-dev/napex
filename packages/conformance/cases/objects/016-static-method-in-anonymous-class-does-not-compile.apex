class Util {
    static Integer twice(Integer n) {
        return n * 2;
    }
    Integer viaInstance(Integer n) {
        return twice(n) + 1;
    }
}
System.debug(Util.twice(4));
System.debug(new Util().viaInstance(4));
