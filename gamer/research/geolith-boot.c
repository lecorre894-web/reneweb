/* Independent libretro frontend for quarantined Neo Geo boot tests. */
#include "libretro.h"
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <stdarg.h>
static const char *dir,*mode;static unsigned tick,frames,visible,changes,last_colors,max_colors;static uint64_t previous,hash;static size_t audio_frames;
static void logger(enum retro_log_level level,const char *fmt,...){if(level<RETRO_LOG_INFO)return;va_list ap;va_start(ap,fmt);vfprintf(stderr,fmt,ap);va_end(ap);}
static bool env(unsigned cmd,void *data){
 switch(cmd){
 case RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY:case RETRO_ENVIRONMENT_GET_SAVE_DIRECTORY:*(const char**)data=dir;return true;
 case RETRO_ENVIRONMENT_GET_LOG_INTERFACE:((struct retro_log_callback*)data)->log=logger;return true;
 case RETRO_ENVIRONMENT_SET_PIXEL_FORMAT:return *(enum retro_pixel_format*)data==RETRO_PIXEL_FORMAT_XRGB8888;
 case RETRO_ENVIRONMENT_GET_VARIABLE:{struct retro_variable*v=data;if(!strcmp(v->key,"geolith_system_type"))v->value=mode;else if(!strcmp(v->key,"geolith_region"))v->value="eu";else return false;return true;}
 case RETRO_ENVIRONMENT_GET_VARIABLE_UPDATE:*(bool*)data=false;return true;
 default:return false;
 }}
static void video(const void *data,unsigned w,unsigned h,size_t pitch){
 if(!data||!w||!h||w>1024||h>1024||pitch<w*4)return;
 frames++;uint64_t k=1469598103934665603ULL;uint32_t seen[64];unsigned n=0;
 for(unsigned y=0;y<h;y+=2){const uint32_t*p=(const uint32_t*)((const char*)data+y*pitch);for(unsigned x=0;x<w;x+=2){uint32_t v=p[x]&0xffffff;k=(k^v)*1099511628211ULL;unsigned j=0;while(j<n&&seen[j]!=v)j++;if(j==n&&n<64)seen[n++]=v;}}
 if(n>2)visible++;if(frames>1&&k!=previous)changes++;previous=k;hash=k;last_colors=n;if(n>max_colors)max_colors=n;
}
static void audio(int16_t l,int16_t r){(void)l;(void)r;audio_frames++;}
static size_t batch(const int16_t*d,size_t n){(void)d;audio_frames+=n;return n;}
static void poll(void){}
static int16_t input(unsigned p,unsigned d,unsigned idx,unsigned id){(void)idx;if(p||d!=RETRO_DEVICE_JOYPAD)return 0;if(id==RETRO_DEVICE_ID_JOYPAD_SELECT&&tick>=180&&tick<188)return 1;if(id==RETRO_DEVICE_ID_JOYPAD_START&&((tick>=240&&tick<248)||(tick>=360&&tick<368)))return 1;if(id==RETRO_DEVICE_ID_JOYPAD_A&&tick>=400&&tick<560&&tick%20<5)return 1;if(id==RETRO_DEVICE_ID_JOYPAD_RIGHT&&tick>=420&&tick<480)return 1;return 0;}
int main(int argc,char**argv){if(argc!=4)return 2;dir=argv[1];mode=argv[2];retro_set_environment(env);retro_set_video_refresh(video);retro_set_audio_sample(audio);retro_set_audio_sample_batch(batch);retro_set_input_poll(poll);retro_set_input_state(input);retro_init();struct retro_game_info game={.path=argv[3]};
 if(!retro_load_game(&game)){fprintf(stderr,"LOAD_FAILED\n");return 3;}
 for(tick=0;tick<1200;tick++)retro_run();
 size_t sz=retro_serialize_size();bool state=false;if(sz>0&&sz<64*1024*1024){void*b=malloc(sz);if(b){state=retro_serialize(b,sz)&&retro_unserialize(b,sz);free(b);}}
 printf("RG_NEO_BOOT {\"frames\":%u,\"visible\":%u,\"changes\":%u,\"maxColors\":%u,\"lastColors\":%u,\"audioFrames\":%zu,\"stateRoundtrip\":%s,\"lastFrameHash\":\"%016llx\"}\n",frames,visible,changes,max_colors,last_colors,audio_frames,state?"true":"false",(unsigned long long)hash);
 retro_unload_game();retro_deinit();return frames>=1190&&visible>10&&changes>2?0:4;
}
