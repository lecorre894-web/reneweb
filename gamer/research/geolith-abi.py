# Load locally built core, check ABI without copyrighted BIOS or content.
import ctypes as C,sys,json
class Info(C.Structure):
    _fields_=[("library_name",C.c_char_p),("library_version",C.c_char_p),("valid_extensions",C.c_char_p),("need_fullpath",C.c_bool),("block_extract",C.c_bool)]
lib=C.CDLL(sys.argv[1])
for name in ["retro_init","retro_deinit","retro_run","retro_load_game","retro_unload_game","retro_set_environment","retro_set_video_refresh","retro_set_audio_sample","retro_set_input_state","retro_get_system_info","retro_serialize","retro_unserialize"]:
    assert getattr(lib,name)
lib.retro_api_version.restype=C.c_uint
assert lib.retro_api_version()==1
info=Info();lib.retro_get_system_info.argtypes=[C.POINTER(Info)];lib.retro_get_system_info(C.byref(info))
assert b"neo" in info.valid_extensions.lower().split(b"|")
print("RG_GEOLITH_ABI_PASS "+json.dumps({"name":info.library_name.decode(),"version":info.library_version.decode(),"extensions":info.valid_extensions.decode(),"api":1,"biosTested":False,"gameTested":False}))
