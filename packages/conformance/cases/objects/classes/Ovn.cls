public class Ovn {
    public class Joined { }
    public class Other { }
    public String f(Iterable<Object> x) { return 'Iterable'; }
    public String f(Joined x) { return 'Joined'; }
    public String g(Other x) { return 'Other'; }
    public String g(Joined x) { return 'Joined'; }
    public String h(Object x) { return 'Object'; }
    public String h(Joined x) { return 'Joined'; }
    public String k(List<String> x) { return 'List'; }
    public String k(Set<String> x) { return 'Set'; }
}
