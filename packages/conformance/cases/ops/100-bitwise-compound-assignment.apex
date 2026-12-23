List<String> out = new List<String>();
Integer i = 12; i &= 10; out.add('int &= ' + i);
i = 12; i |= 3; out.add('int |= ' + i);
i = 12; i ^= 10; out.add('int ^= ' + i);
i = 3; i <<= 4; out.add('int <<= ' + i);
i = 256; i >>= 4; out.add('int >>= ' + i);
i = -256; i >>= 4; out.add('int >>= neg ' + i);
i = -256; i >>>= 4; out.add('int >>>= neg ' + i);
i = 1; i <<= 31; out.add('int <<= 31 ' + i);
i = 1; i <<= 32; out.add('int <<= 32 ' + i);
i = 1; i <<= 33; out.add('int <<= 33 ' + i);
i = 1; i <<= -1; out.add('int <<= -1 ' + i);
i = -1; i >>>= 31; out.add('int >>>= 31 ' + i);
i = -1; i >>>= 32; out.add('int >>>= 32 ' + i);
i = 2147483647; i <<= 1; out.add('int overflow ' + i);
i = -1; i &= 255; out.add('int &= neg ' + i);
Long l = 12L; l &= 10L; out.add('long &= ' + l);
l = 12L; l |= 3L; out.add('long |= ' + l);
l = 12L; l ^= 10L; out.add('long ^= ' + l);
l = 3L; l <<= 40; out.add('long <<= 40 ' + l);
l = 1L; l <<= 63; out.add('long <<= 63 ' + l);
l = 1L; l <<= 64; out.add('long <<= 64 ' + l);
l = -1024L; l >>= 4; out.add('long >>= ' + l);
l = -1024L; l >>>= 4; out.add('long >>>= ' + l);
l = -1L; l >>>= 63; out.add('long >>>= 63 ' + l);
l = 5L; Integer small = 3; l &= small; out.add('long &= int ' + l);
l = 5L; l |= small; out.add('long |= int ' + l);
l = 5L; l <<= small; out.add('long <<= int ' + l);
Boolean b = true; b &= false; out.add('bool &= ' + b);
b = false; b |= true; out.add('bool |= ' + b);
b = true; b ^= true; out.add('bool ^= ' + b);
b = true; b ^= false; out.add('bool ^= 2 ' + b);
Boolean n = null;
try { b = true; b &= n; out.add('bool &= null ' + b); } catch (Exception e) { out.add('bool &= null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { b = true; b |= n; out.add('bool |= null ' + b); } catch (Exception e) { out.add('bool |= null ' + e.getTypeName() + ' ' + e.getMessage()); }
Integer ni = null;
try { i = 1; i |= ni; out.add('int |= null ' + i); } catch (Exception e) { out.add('int |= null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { ni |= 1; out.add('null |= 1 ' + ni); } catch (Exception e) { out.add('null |= 1 ' + e.getTypeName() + ' ' + e.getMessage()); }
// plain operators for reference
out.add('plain ' + (12 & 10) + ' ' + (12 | 3) + ' ' + (12 ^ 10) + ' ' + (3 << 4) + ' ' + (-256 >> 4) + ' ' + (-256 >>> 4) + ' ' + (~5));
// fields and indexes
Integer[] arr = new Integer[]{ 6, 6 }; arr[0] &= 3; arr[1] |= 1; out.add('list elements ' + arr);
Map<String, Integer> m = new Map<String, Integer>{ 'a' => 1 }; m.put('a', m.get('a') | 6); out.add('map ' + m);
for (String s : out) System.debug(s);
