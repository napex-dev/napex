// A method name Map does not have (Java's getOrDefault) is a compile error that names both type arguments.
Map<String, Integer> m = new Map<String, Integer>();
Integer n = m.getOrDefault('a', 1);
