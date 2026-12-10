import { useEffect, useRef, useState } from 'react'
import type { Product } from '../catalog'
import { featureLabels } from '../recommend'
import { ProductImage, productGalleryImages } from './ProductImage'

type Controls = { pose(yaw:number, zoom:number):void; dispose():void }

export function ProductView({ product }: { product: Product }) {
  const [show,setShow] = useState(false)
  const [ready,setReady] = useState(false)
  const [blocked,setBlocked] = useState(false)
  const [zoom,setZoom] = useState(1)
  const [yaw,setYaw] = useState(.43)
  const [ports,setPorts] = useState(false)
  const [photo,setPhoto] = useState<0 | 1>(0)
  const gallery = productGalleryImages(product)
  const frame=useRef<HTMLDivElement>(null)
  const controls=useRef<Controls|null>(null)
  const drag=useRef<{x:number; yaw:number}|null>(null)

  useEffect(()=>{
    if (!show) return
    let active=true
    setReady(false);setBlocked(false)
    void import('./inspectModel').then(({inspectModel})=>{
      if (!active || !frame.current) return
      const viewer=inspectModel(frame.current,product)
      if (!viewer) {setBlocked(true);return}
      controls.current=viewer;setReady(true)
    }).catch(()=>{if(active)setBlocked(true)})
    return ()=>{active=false;controls.current?.dispose();controls.current=null}
  },[show,product])

  useEffect(()=>{ if (ready) controls.current?.pose(yaw,zoom) },[yaw,zoom,ready])
  return <div className="detail-media">
    <div className="product-art detail-art inspect-stage" data-product={product.id} data-visual>
      {(!show || !ready) && <ProductImage product={product} variant={photo === 0 ? 'primary' : 'secondary'} priority={photo === 0} />}
      {show && <div ref={frame} className="inspect-canvas" aria-hidden="true" onPointerDown={(event)=>{
        if (!ready) return
        drag.current={x:event.clientX,yaw};event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerMove={(event)=>{
        if (drag.current) setYaw(drag.current.yaw+(event.clientX-drag.current.x)*.014)
      }} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} />}
    </div>
    <div className="product-gallery" role="group" aria-label={`${product.name} 제품 이미지 선택`}>
      {gallery.map((image, index) => <button key={image.label} type="button" aria-label={`${image.label} 보기`}
        aria-pressed={!show && photo === index} onClick={() => { setShow(false); setPhoto(index as 0 | 1) }}>
        <img src={image.src} alt="" loading="lazy" width="120" height="90" />
        <span>{image.label}</span>
      </button>)}
    </div>
    <p className="gallery-caption">콘셉트 이미지 · 실제 제품 사진이 아닙니다.</p>
    <div className="flow-actions">
      <button className="text-link" type="button" aria-pressed={show} onClick={()=>setShow(!show)}>3D 모델</button>
      {show && ready && <>
        <button className="text-link" type="button" onClick={()=>setYaw((current)=>current-.39)}>왼쪽 회전</button>
        <button className="text-link" type="button" onClick={()=>setYaw((current)=>current+.39)}>오른쪽 회전</button>
        <button className="text-link" type="button" disabled={zoom>=1.48} onClick={()=>setZoom((current)=>Math.min(1.48,current+.16))}>확대</button>
        <button className="text-link" type="button" disabled={zoom<=.68} onClick={()=>setZoom((current)=>Math.max(.68,current-.16))}>축소</button>
        <button className="text-link" type="button" onClick={()=>{setYaw(.43);setZoom(1)}}>보기 초기화</button>
      </>}
      <button className="text-link" type="button" aria-expanded={ports} onClick={()=>setPorts(!ports)}>연결 기능 보기</button>
    </div>
    {show && <p className="helper">{blocked?'이 환경에서는 대체 이미지를 표시합니다.':ready?'드래그하거나 회전 버튼으로 볼 수 있습니다. 실물 치수나 포트 위치를 나타내지 않는 가상 모델입니다.':'가상 모델 불러오는 중'}</p>}
    {ports && <p className="helper">연결·확장 정보 · {product.hardware.features.map((feature)=>featureLabels[feature]).join(' · ') || '정보 없음'}</p>}
  </div>
}

