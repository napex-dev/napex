Inh_Shape s = new Inh_Circle(2);
System.debug(s.describe());
Inh_HasArea a = new Inh_Circle(1);
System.debug(a.area());
System.debug(s.kind());
System.debug(Inh_Shape.Kind.ROUND.ordinal());
System.debug(s);
