import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

export interface VideoItem {
  title: string;
  src: string;
  poster?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  video: VideoItem | null;
}

export default function VideoPlayerModal({ open, onOpenChange, video }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black border-none">
        <DialogHeader className="px-5 pt-4 pb-2 bg-black">
          <DialogTitle className="text-white text-base font-semibold pr-8">
            {video?.title ?? 'Video'}
          </DialogTitle>
        </DialogHeader>
        <div className="relative w-full bg-black aspect-video">
          {video && (
            <video
              key={video.src}
              src={video.src}
              poster={video.poster}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            >
              Your browser does not support the video tag.
            </video>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
