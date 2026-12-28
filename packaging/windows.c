/* AWC portable Windows desktop entry point. No shell command or remote URL. */
#ifdef _MSC_VER
#include <windows.h>
#include <shellapi.h>
typedef wchar_t W;
#else
typedef unsigned short W;
typedef unsigned int DWORD;
typedef long long INT_PTR;
extern DWORD GetModuleFileNameW(void*,W*,DWORD);
extern void ExitProcess(DWORD) __attribute__((noreturn));
extern INT_PTR ShellExecuteW(void*,const W*,const W*,const W*,const W*,int);
extern int MessageBoxW(void*,const W*,const W*,unsigned);
#endif
static W file[32768];
static const W name[]=L"Aether.html";
void entry(void) {
    DWORD n=GetModuleFileNameW(0,file,32768);
    if (n>0 && n<32768) {
        while(n && file[n-1]!=L'\\') --n;
        if(n && n+sizeof(name)/sizeof(W)<32768) {
            for(DWORD i=0;i<sizeof(name)/sizeof(W);++i) file[n+i]=name[i];
            if((INT_PTR)ShellExecuteW(0,L"open",file,0,0,1)>32) ExitProcess(0);
        }
    }
    MessageBoxW(0,L"Extraia o ZIP completo e abra Aether.html em um navegador com WebGL.",L"Aether World Converter",16);
    ExitProcess(2);
}

