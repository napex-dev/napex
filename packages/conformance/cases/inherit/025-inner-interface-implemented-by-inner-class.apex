Inh_Shape.Visitor v = new Inh_Visitors.LabelVisitor();
System.debug(v.visit(new Inh_Circle(1)));
System.debug(Inh_Visitors.run(new Inh_Circle(3)));
