Type t = Type.forName('Ops_Widget');
Object o = t.newInstance();
System.debug(o instanceof Ops_Widget);
System.debug(((Ops_Widget) o).size);
System.debug(Type.forName('Ops_NoSuchClass'));
System.debug(Type.forName('ops_widget').getName());
