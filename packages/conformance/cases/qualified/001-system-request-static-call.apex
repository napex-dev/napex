// A source class named Request does not capture System.Request.
System.debug(System.Request.getCurrent().getRequestId() != null);
System.Request current = System.Request.getCurrent();
System.debug(current.getRequestId() != null);
Object o = current;
System.debug(o instanceof System.Request);
System.debug(o instanceof Request);
System.debug(Request.tag());
System.debug(new Request().who());
